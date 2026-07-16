import React, { useEffect, useState } from "react";

type User = {
  _id: number;
  realName: string;
  email: string;
};

const GroupMembers = ({
  id,
  onClose,
}: {
  id: String | undefined;
  onClose: Function;
}) => {
  const [members, setMembers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [filter, setFilter] = useState<User[]>([]);

  const handleSave = async () => {
    const ids = members.map((u) => u._id);

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/admin/${id}/add-users`,
      {
        credentials: "include",
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ users: ids }),
      },
    );
    const result = await res.json();
    console.log(result);
    if (result.success) {
      alert("done");
      onClose();
    } else {
      alert("something went wrong try again later !");
    }
  };

  const addMember = (user: User) => {
    if (!members.find((m) => m._id === user._id)) {
      setMembers([...members, user]);
    }
  };

  const removeMember = (id: number) => {
    setMembers(members.filter((m) => m._id !== id));
  };

  const handleSearch = (e: any) => {
    const search = e.target.value.toLowerCase();
    if (search == "") {
      return setFilter([]);
    }
    const data = allUsers.filter(
      (u) =>
        u.realName.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search),
    );

    setFilter(data);
  };

  useEffect(() => {
    const grpMem = async () => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/admin/group/getgroupMember/${id}`,
        {
          method: "GET",
          credentials: "include",
        },
      );
      const data = await res.json();
      setMembers(data.mem.users);
      setAllUsers(data.allusers);
    };
    grpMem();
  }, []);

  return (
    <div
      className="bg-white text-black w-full  max-w-2xl  rounded-xl shadow-xl 
              transform transition-all duration-300 p-4"
    >
      <div className="relative">
        <span className="absolute top-1 left-2">🔎</span>
        <input
          type="text"
          onChange={(e) => handleSearch(e)}
          className="w-full outline-2 outline-blue-200    focus:outline-blue-500 rounded-lg  px-10 py-1"
        />
        <div
          className={`${filter.length > 0 ? "" : "hidden"} shadow-[2px_18px_7px_8px_rgba(0,0,0,0.1)] absolute rounded-lg  top-10 left-1/2 w-full -translate-x-1/2 bg-white border-2 border-gray-300  p-2  slim-scroll overflow-auto max-h-130  `}
        >
          <div className="space-y-2 ">
            {filter.map((user) => {
              const isMember = members.some((m) => m._id === user._id);

              return (
                <div
                  key={user._id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium">{user.realName}</p>
                    <p className="text-sm text-gray-500">{user.email}</p>
                  </div>

                  <div className="space-x-2 flex">
                    <button
                      disabled={!isMember}
                      onClick={() => removeMember(user._id)}
                      className="disabled:text-gray-400 disabled:bg-gray-300 text-white py-1.5 px-3 rounded-lg bg-red-400 text-sm"
                    >
                      Remove
                    </button>
                    <button
                      disabled={isMember}
                      onClick={() => addMember(user)}
                      className={`  px-3 py-1 rounded-md text-sm text-white
          ${
            isMember
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-500 hover:bg-green-600"
          }`}
                    >
                      {isMember ? "Added" : "Add"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <h2 className="text-lg font-semibold my-2">Group Members</h2>

      {/* Member List */}

      <div className="max-h-50 min-h-20 rounded-lg overflow-y-auto border border-gray-300 p-2 slim-scroll">
        <div className="space-y-3 ">
          {members.length > 0 &&
            members.map((member) => (
              <div
                key={member._id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium">{member.realName}</p>
                  <p className="text-sm text-gray-500">{member.email}</p>
                </div>

                <button
                  onClick={() => removeMember(member._id)}
                  className="text-white py-1.5 px-3 rounded-lg bg-red-400 text-sm"
                >
                  Remove
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* Add Users */}
      <h3 className="mt-6 mb-2 font-semibold">Add Participants</h3>
      <div className="max-h-50 min-h-20 rounded-lg overflow-y-auto  border border-gray-300 p-2 slim-scroll">
        <div className="space-y-2 overflow-y-auto">
          {allUsers.map((user) => {
            const isMember = members.some((m) => m._id === user._id);

            return (
              <div
                key={user._id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div>
                  <p className="font-medium">{user.realName}</p>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>

                <button
                  disabled={isMember}
                  onClick={() => addMember(user)}
                  className={`px-3 py-1 rounded-md text-sm text-white
          ${
            isMember
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-500 hover:bg-green-600"
          }`}
                >
                  {isMember ? "Added" : "Add"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <button
        className="flex p-2 justify-center bg-amber-200 mt-3 rounded-xl hover:bg-amber-300 w-full"
        onClick={handleSave}
      >
        Save
      </button>
    </div>
  );
};

export default GroupMembers;

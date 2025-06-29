export type Book = {
    key: string;
    cover_i?: number;
    title: string;
    author_name?: string[];
    first_publish_year?: number;
    publisher?: string[];
    subject?: string[];
    isbn?: string[];
  };
  
  export type RootStackParamList = {
    Tabs: undefined;
    EditProfile: {
      bio: string;
      profilePicUri: string | null;
    };
    Login: undefined;
    Register: undefined;
  };
  